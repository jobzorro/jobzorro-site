/* 3안 동작: 탭, 고정 줄 높이, 검색 결과를 탭으로 나누기 */
(function () {
  var D = document, R = D.documentElement, W = window;
  function px() {
    var h = 0; D.querySelectorAll('header.zn, nav.dz-sub').forEach(function (e) { var s = getComputedStyle(e); if (/sticky|fixed/.test(s.position) && s.display !== 'none') h += e.offsetHeight; });
    var z = D.querySelector('nav.zb'), t = z && getComputedStyle(z).display !== 'none' ? z.offsetHeight : 0;
    R.style.setProperty('--u3-top', h + 'px'); R.style.setProperty('--u3-tb', t + 'px'); return h;
  }
  px(); W.addEventListener('resize', px); W.addEventListener('load', px);
  // 1) 탭 (글은 HTML 에 다 있고, 고른 칸만 보인다)
  var nav = D.querySelector('.u3 .u3-tabs'), ps = D.querySelectorAll('.u3-p');
  function show(k, move) {
    var ok = false; ps.forEach(function (p) { if (p.dataset.t === k) ok = true; }); if (!ok) return false;
    ps.forEach(function (p) { p.classList.toggle('on', p.dataset.t === k); });
    nav.querySelectorAll('a').forEach(function (a) { var on = a.dataset.t === k; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    D.querySelectorAll('.u3-btn[data-go]').forEach(function (b) { if (!b.dataset.w) { b.dataset.w = b.textContent; b.dataset.g = b.dataset.go; } var here = b.dataset.g === k, f = ps[0].dataset.t; b.dataset.go = here ? f : b.dataset.g; b.textContent = here ? nav.querySelector('a[data-t="' + f + '"]').textContent + ' 보기' : b.dataset.w; b.href = '#t-' + b.dataset.go; });
    if (move) { var y = nav.getBoundingClientRect().top + scrollY - px(), st = nav.parentNode.getBoundingClientRect().top + scrollY; if (scrollY > y - 1 || move === 2) scrollTo({ top: Math.max(0, W.innerWidth > 960 && nav.closest('.u3c') ? st - px() - 20 : y) }); }
    return true;
  }
  if (nav && ps.length) {
    D.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-t], .u3-btn[data-go]'); if (!a) return; var k = a.dataset.t || a.dataset.go;
      if (a.getAttribute('href').charAt(0) !== '#') return;
      if (show(k, a.dataset.go ? 2 : 1)) { e.preventDefault(); history.replaceState(null, '', '#t-' + k); }
    });
    var from = function () { var h = decodeURIComponent(location.hash.slice(1)); if (!h) return; if (h.indexOf('t-') === 0) return show(h.slice(2), 2); var el = D.getElementById(h), p = el && el.closest('.u3-p'); if (p) { show(p.dataset.t); setTimeout(function () { scrollTo({ top: el.getBoundingClientRect().top + scrollY - px() - nav.offsetHeight - 10 }); }, 60); } };
    from(); W.addEventListener('hashchange', from);
  }
  // 2) 폰 첫 화면: 검색 먼저, 숫자는 그 밑 상자에 2x2
  function stats() {
    if (W.innerWidth > 640) return; var dl = D.querySelector('dl.stats, dl.hstats, dl.v2-stats'), f = D.querySelector('form.search, form.v2-search, .hero .search'); if (!dl || !f) return;
    if (!dl.classList.contains('u3-one')) { dl.classList.add('u3-one'); var here = D.querySelector('.dz-here, .dz-short'); if (here) { f.after(here); here.after(dl); } else f.after(dl); }
    dl.querySelectorAll(':scope > div').forEach(function (d) { var v = d.querySelector('dd'); d.classList.toggle('nil', !v || /^[-–\s]*$/.test(v.textContent)); });
  }
  stats(); [300, 900, 2500].forEach(function (t) { setTimeout(stats, t); }); var sdl = D.querySelector('dl.stats, dl.hstats, dl.v2-stats'); if (sdl && W.MutationObserver) new MutationObserver(stats).observe(sdl, { childList: true, subtree: true, characterData: true });   // 숫자가 늦게 와도 '집계 중'이 바로 바뀌게
  // 3) 회사 판단 검색 결과: 칸마다 표를 달고 탭으로 나눈다
  var out = D.getElementById('out');
  if (out && R.dataset.dzp === 'company') {
    var KEY = { s1: 'v', s2: 'pay', s3: 'fin', s4: 'fin', s5: 'fin', s6: 'news', s7: 'news', s8: 'iv', s9: 'v' };
    var cut = function () {
      var h = out.querySelector(':scope > .head'), b = out.querySelector(':scope > .board'); if (!h || !b || out.querySelector('.u3-tabs')) { if (!h || !b) out.removeAttribute('data-u3t'); return; }
      [].forEach.call(out.children, function (e) { if (e === h || e.matches('.fixbox, .askz')) return; e.dataset.u3 = KEY[e.id] || 'v'; });
      var n = D.createElement('nav'); n.className = 'u3-tabs res'; n.setAttribute('aria-label', '회사 화면 칸');
      if (h.querySelector('.fbchip')) { var fn = D.createElement('p'), f1 = out.querySelector(':scope > [data-u3="fin"]'); fn.className = 'u3-fb'; fn.dataset.u3 = 'fin'; fn.textContent = '핀보드와 제휴해 재무카드를 보여 드려요. 회사 이름을 누르면 열려요.'; if (f1) f1.before(fn); }   // 띠지에 있던 제휴 안내
      n.innerHTML = [['v', '판정'], ['pay', '연봉'], ['fin', '재무'], ['news', '뉴스'], ['iv', '면접']].filter(function (x) { return out.querySelector(':scope > [data-u3="' + x[0] + '"]'); }).map(function (x) { return '<a href="#" data-r="' + x[0] + '">' + x[1] + '</a>'; }).join('');
      h.after(n); var zo = out.querySelector(':scope > .zorro'), ac = out.querySelector(':scope > .acts'); var ak = out.querySelector(':scope > .askz'), fx = out.querySelector(':scope > .fixbox'); if (ak && fx) fx.before(ak); if (zo) { n.after(zo); if (ac) zo.after(ac); }   // 결론 → 이유 → 하트·공유 순서
      var go = function (k, mv) { out.dataset.u3t = k; n.querySelectorAll('a').forEach(function (a) { a.classList.toggle('on', a.dataset.r === k); }); if (mv) { var y = n.getBoundingClientRect().top + scrollY - px(); if (scrollY > y) scrollTo({ top: y }); } };
      var tr = h.querySelector('.tier'); if (tr && /가운데 급/.test(tr.textContent)) tr.textContent = '내 스펙에 따라 달라요';
      if (W.innerWidth <= 640) {   // 안내 글은 한마디 밑으로, 카드 저장은 하트 옆으로 (링크 공유는 아래 고정 줄에 있다)
        var ds = h.querySelector('.disc1'), cb = D.getElementById('b-card'); if (ds && zo) { ds.dataset.u3 = 'v'; zo.after(ds); }
        if (ac && cb) { var sb = D.createElement('button'); sb.type = 'button'; sb.className = 'act u3-cardb'; sb.textContent = '결과 카드 저장'; sb.onclick = function () { cb.click(); }; var ht = ac.querySelector('#b-heart'); if (ht) ht.after(sb); else ac.prepend(sb); }
      }
      n.onclick = function (e) { var a = e.target.closest('a'); if (!a) return; e.preventDefault(); go(a.dataset.r, 1); };
      b.addEventListener('click', function (e) { var i = [].indexOf.call(b.children, e.target.closest('.board > *')); if (i > 0) go(i === 1 ? 'pay' : 'fin', 1); });
      go('v');
    };
    new MutationObserver(cut).observe(out, { childList: true }); cut();
  }
  // 4) 폰: 판정 바뀐 회사를 검색창 밑으로 옮긴다
  function chg() {
    var c = out && out.querySelector('.intro .chg'), f = D.querySelector('.hero dl.stats.u3-one') || D.querySelector('.hero form.search'); if (!c || !f || W.innerWidth > 767) return;
    var o = D.querySelector('.u3-chg'); if (o) o.remove(); c.classList.add('u3-chg'); f.after(c);
  }
  function chgd() { var c = D.querySelector('.chg'), t = c && c.querySelector('h2'), m = c && c.querySelector('.chg-h small'); if (!t || !m || !/^최근/.test(t.textContent) || m.dataset.ok) return; m.dataset.ok = 1; var n = 2; try { n = Math.round(BOOT.CHG.days / 7) || 2; } catch (e) {} t.textContent = '최근 ' + n + '주 판정 바뀐 회사'; m.textContent = ''; }   // 날짜가 오래돼 보이지 않게 기간으로
  if (out && R.dataset.dzp === 'company') { chgd(); new MutationObserver(function () { chgd(); chg(); }).observe(out, { childList: true }); setTimeout(chg, 50); setTimeout(chg, 1000); }
  // 5) 직무 비교 항목을 탭으로 (다시 그려지면 다시 나눈다)
  function split(box, items, label, at) {   // items: [이름, [요소들]]
    if (items.length < 2) return; var keep = box.dataset.u3k || items[0][0]; if (!items.some(function (x) { return x[0] === keep; })) keep = items[0][0];
    var n = D.createElement('nav'); n.className = 'u3-tabs u3-split'; n.setAttribute('aria-label', label);
    n.innerHTML = items.map(function (x) { return '<a href="#">' + x[0] + '</a>'; }).join('');
    var go = function (k, mv) { box.dataset.u3k = k; items.forEach(function (x, i) { n.children[i].classList.toggle('on', x[0] === k); x[1].forEach(function (e) { e.toggleAttribute('data-u3h', x[0] !== k); }); }); if (mv) { var y = n.getBoundingClientRect().top + scrollY - px(); if (scrollY > y) scrollTo({ top: y }); } };
    n.onclick = function (e) { var a = e.target.closest('a'); if (!a) return; e.preventDefault(); go(a.textContent, 1); }; at(n); go(keep);
  }
  if (out && R.dataset.dzp === 'compare') {
    var CG = [['한눈에', /연봉|전공|AI|난이도|현직자 자료/], ['하는 일', /하는 일|하루|현실|산업/], ['역량', /스킬|역량|도구|용어|자격/], ['들어가기', /./]];
    var cm = function () {
      var c = out.querySelector('.cmp'); if (!c || c.dataset.u3k) return; var B = CG.map(function (g) { return [g[0], []]; }), cur = null;
      [].forEach.call(c.children, function (e) { if (e.classList.contains('head')) return; if (e.classList.contains('k')) { var t = e.textContent; cur = B[CG.findIndex(function (g) { return g[1].test(t); })]; } if (cur) cur[1].push(e); });
      split(c, B.filter(function (x) { return x[1].length; }), '비교 항목', function (n) { n.style.gridColumn = '1 / -1'; var h = c.querySelectorAll('.head'); h[h.length - 1].after(n); });
    };
    new MutationObserver(cm).observe(out, { childList: true }); cm();
  }
  // 6) 1분 진단: 한 번에 한 질문
  var qs = [].slice.call(D.querySelectorAll('main section.q')), goB = D.querySelector('main .go');
  if (R.dataset.dzp === 'fit' && qs.length > 2 && goB) {
    var at = 0, st = D.createElement('div'), nx = D.createElement('div'); st.className = 'u3-step'; nx.className = 'u3-go'; st.setAttribute('aria-live', 'polite');
    nx.innerHTML = '<button type="button" class="u3-btn">← 이전</button><button type="button" class="u3-btn k">다음 →</button>'; qs[0].before(st); goB.before(nx);
    var step = function (n, mv) { at = Math.max(0, Math.min(qs.length - 1, n)); qs.forEach(function (e, i) { e.toggleAttribute('data-u3h', i !== at); }); goB.toggleAttribute('data-u3h', at !== qs.length - 1); st.innerHTML = '<span>' + (at + 1) + ' / ' + qs.length + '</span><i style="--w:' + (at + 1) / qs.length * 100 + '%"></i>'; nx.children[0].hidden = !at; nx.children[1].hidden = at === qs.length - 1; if (mv) { var y = st.getBoundingClientRect().top + scrollY - px() - 14; if (scrollY > y) scrollTo({ top: y }); } };
    nx.onclick = function (e) { var b = e.target.closest('button'); if (b) step(at + (b === nx.children[0] ? -1 : 1), 1); }; step(0);
  }
  // 6-2) 면접 질문: 위 단추를 누른 갈래만 보인다 (직무를 고르면 직무별 질문)
  var iq = [].slice.call(D.querySelectorAll('main > section.iq-sec, .iq-sec'));
  if (R.dataset.dzp === 'interview' && iq.length > 1) {
    var bar = D.querySelector('.iq-bar'), chips = [].slice.call(bar.querySelectorAll('a[href^="#"]')).filter(function (a) { return iq.some(function (e) { return '#' + e.id === a.getAttribute('href'); }); });
    var iqs = function (id) { iq.forEach(function (e) { e.toggleAttribute('data-u3h', e.id !== id); }); chips.forEach(function (a) { var on = a.getAttribute('href') === '#' + id; a.classList.toggle('u3-on', on); a.classList.toggle('u3-off', !on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); };
    var byHash = function () { var id = decodeURIComponent(location.hash.slice(1)), e = id && D.getElementById(id), s = e && e.closest('.iq-sec'); iqs(s ? s.id : id ? 'jobs' : 'common'); };
    chips.forEach(function (a) { a.addEventListener('click', function (e) { var id = a.getAttribute('href').slice(1); if (!D.getElementById(id)) return; e.preventDefault(); iqs(id); history.replaceState(null, '', '#' + id); var y = bar.getBoundingClientRect().top + scrollY - px(); if (scrollY > y) scrollTo({ top: y }); }); });
    bar.addEventListener('change', function () { iqs('jobs'); }, true); bar.addEventListener('click', function (e) { var t = e.target.closest('a, button'); if (t && chips.indexOf(t) < 0 && !/dz-|prev|next/.test(t.className)) iqs('jobs'); }, true); W.addEventListener('hashchange', byHash); byHash();
  }
  // 7) 직무 설명 접기 · 연봉 검색 결과에서 판정으로
  var sm = D.querySelector('.u3-sum'), mo = D.querySelector('.u3-more');
  if (sm && mo) { mo.hidden = sm.scrollHeight <= sm.clientHeight + 2; mo.onclick = function () { sm.classList.add('all'); mo.hidden = true; }; }
  if (R.dataset.dzp === 'salary') { var pc = D.getElementById('p-co'), jump = function () { pc.querySelectorAll('h2 .fbslot[data-k]').forEach(function (e) { var h = e.closest('h2').parentNode; if (h.querySelector('.u3-jump')) return; var d = D.createElement('div'); d.className = 'u3-jump'; d.innerHTML = '<a class="u3-btn k">이 회사, 가도 될까? 판정 보기 →</a>'; d.firstChild.href = '/company/#' + encodeURIComponent(e.dataset.k.split('|')[0]); h.append(d); }); }; if (pc) { new MutationObserver(jump).observe(pc, { childList: true, subtree: true }); jump(); } }
  // 8) 연봉 검색 결과: 1억 넘는 금액은 회사 화면과 같게 적고, 왼쪽에 고를 목록이 없으면 넓게 펼친다
  var sh = D.getElementById('sheet');
  if (R.dataset.dzp === 'salary' && sh) {
    var eok = function (t) { return t.replace(/(^|[^~\d,.])(\d{1,3}(?:,\d{3})+)만원/g, function (m, p, x) { var v = +x.replace(/,/g, ''), a = v % 1e4; return v < 1e4 ? m : p + Math.floor(v / 1e4) + '억' + (a ? ' ' + a.toLocaleString('ko-KR') + '만' : '') + '원'; }); };
    var tidy = function () {
      var w = D.createTreeWalker(sh, 4), t; while ((t = w.nextNode())) { if (t.nodeValue.indexOf('만원') < 0 || t.parentNode.closest('.vbadge, option, button, .rep-form')) continue; var x = eok(t.nodeValue); if (x !== t.nodeValue) t.nodeValue = x; }
      var v = sh.querySelector('.avg .v'), f = v && v.firstChild; if (f && f.nodeType === 3 && /^\d{1,3}(,\d{3})+$/.test(f.nodeValue) && v.children.length) { var n = +f.nodeValue.replace(/,/g, ''); if (n >= 1e4) { f.nodeValue = Math.floor(n / 1e4) + '억' + (n % 1e4 ? ' ' + (n % 1e4).toLocaleString('ko-KR') : ''); if (!(n % 1e4)) v.children[0].textContent = '원'; } }
      var rs = D.getElementById('results'); sh.parentNode.classList.toggle('u3-wide', !!sh.querySelector('.detail h2') && (!rs || rs.offsetHeight < 40));
    };
    new MutationObserver(tidy).observe(sh.parentNode, { childList: true, subtree: true }); tidy();
  }
  // 9) 회사 목록: 100곳씩
  var cu = D.getElementById('dzCm');
  if (cu) {
    var li = [].slice.call(cu.children), cap = 100, box = D.createElement('div'); box.className = 'u3-lm'; box.innerHTML = '<button type="button" class="u3-btn k"></button><button type="button" class="u3-btn">이 쪽 전부 보기</button>'; cu.after(box);
    var lay = function () { var f = cu.getAttribute('data-f'), n = 0; li.forEach(function (e) { var k = e.dataset.k, ok = !f || k === 'b' || k === f; if (ok) n++; e.classList.toggle('u3-cut', ok && n > cap); }); cu.classList.add('u3-ok'); var left = n - cap; box.hidden = left <= 0; box.style.display = left <= 0 ? 'none' : ''; box.children[0].textContent = Math.min(100, left) + '곳 더 보기 (남은 ' + left.toLocaleString('ko-KR') + '곳)'; };
    box.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; cap = b === box.children[0] ? cap + 100 : 1e9; lay(); };
    new MutationObserver(function () { cap = 100; lay(); }).observe(cu, { attributes: true, attributeFilter: ['data-f'] }); lay();
  }
  W.u3show = show;
})();
