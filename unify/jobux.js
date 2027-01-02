/* 직무 화면 보기 좋게 (2027-01-01 시안). 글은 한 자도 바꾸지 않고 담는 칸만 바꾼다. 직무 쪽과 목록에서 뜨는 창이 같이 쓴다: JX(칸) */
(function () {
  var D = document, W = window;
  function el(t, c, x) { var e = D.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function sents(s) { return s.trim().split(/(?<=[.?!][’”'")\]]?)\s+(?=[^\s)])/); }
  function lead(box, text) {   // 첫 문장은 굵게, 나머지는 작게. 나머지가 있으면 true
    var a = sents(text), h = el('b', 'jx-h', a[0]); box.append(h); if (a.length > 1) { box.append(' ', el('span', 'jx-r', a.slice(1).join(' '))); return true; } return false;
  }
  var DAY = [[/출근/, '출근'], [/아침/, '아침'], [/오전/, '오전'], [/점심/, '점심'], [/오후/, '오후'], [/저녁/, '저녁'], [/퇴근/, '퇴근'], [/밤|새벽|야간/, '밤'], [/월말/, '월말'], [/월초/, '월초'], [/분기/, '분기'], [/매일|하루/, '매일'], [/매주|주 단위|주간|주 \d|[월화수목금]요일/, '매주'], [/매월|매달|월 단위|월간/, '매월'], [/연말|연초|연간|매년/, '해마다'], [/외근|출장/, '외근'], [/시즌|성수기|시기/, '시즌']];
  function when(s) { var b = null, p = 99; DAY.forEach(function (d) { var m = d[0].exec(s); if (m && m.index < p && m.index < 14) { p = m.index; b = d[1]; } }); return b; }
  var n = 0;
  function pick(labels, panes, label) {   // 골라 보기: 단추 줄 + 하나만 보이기
    var r = el('div', 'jx-pick'), id = 'jx' + (++n); r.setAttribute('role', 'tablist'); r.setAttribute('aria-label', label);
    function go(i, f) { [].forEach.call(r.children, function (b, k) { var on = k === i; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on) { panes[k].removeAttribute('data-jx-off'); if (f) { b.focus(); b.scrollIntoView({ block: 'nearest', inline: 'center' }); } } else panes[k].setAttribute('data-jx-off', ''); }); }
    labels.forEach(function (t, i) { var b = el('button', '', t); b.type = 'button'; b.id = id + i; b.setAttribute('role', 'tab'); panes[i].setAttribute('role', 'tabpanel'); panes[i].setAttribute('aria-labelledby', b.id); b.onclick = function () { go(i, 1); }; r.append(b); });
    r.onkeydown = function (e) { var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); go(([].indexOf.call(r.children, D.activeElement) + d + labels.length) % labels.length, 1); };
    go(0); return r;
  }
  function JX(root) {
    if (!root || root.querySelector('.jx-say, .jx-en') && root.classList.contains('jx')) return; root.classList.add('jx'); var nar = function () { return root.clientWidth <= 640; }, fitw = function () { root.classList.toggle('jx-nar', nar()); }; fitw(); if (!root._jx) { root._jx = 1; W.addEventListener('resize', fitw); } var q = function (s) { return [].slice.call(root.querySelectorAll(s)); };
    q('.day').forEach(function (d) {
      var b = d.querySelector('b'), t = ''; [].slice.call(d.childNodes).forEach(function (x) { if (x !== b) { t += x.textContent; x.remove(); } });
      var ol = el('ol', 'jx-c'), last = ''; sents(t).forEach(function (s) { var li = el('li'), w = when(s); if (w && w !== last) { li.append(el('i', '', w)); last = w; } li.append(s, ' '); ol.append(li); }); d.append(ol); d.classList.add('jx-day');
    });
    q('ul.list').forEach(function (u) {
      if (u.classList.contains('jx-task') || u.closest('.cov-two')) return; var L = [].slice.call(u.children), h2 = (u.closest('.sec') || root).querySelector('h2, h3'), ti = h2 ? h2.textContent : '';
      u.classList.add('jx-c'); if (/맞습니다/.test(ti)) { u.classList.add('jx-fit'); return; }
      if (/^하는 일/.test(ti)) { u.classList.add('jx-task'); return; }
      u.classList.add('jx-say'); var any = 0;
      L.forEach(function (li, i) {
        var t = li.textContent; li.textContent = ''; li.append(el('span', 'jx-n', i + 1)); li.firstChild.setAttribute('aria-hidden', 'true');
        if (lead(li, t)) { any++; li.classList.add('jx-f'); var c = el('span', 'jx-t'); li.append(c); if (i === 0) li.classList.add('on'); li.onclick = function () { if (nar() && !String(getSelection())) { li.classList.toggle('on'); acc(li); sync(); } }; li.onkeydown = function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === li) { e.preventDefault(); li.onclick(); } }; acc(li); }
      });
      function acc(li) { if (nar()) { li.tabIndex = 0; li.setAttribute('role', 'button'); li.setAttribute('aria-expanded', li.classList.contains('on')); } }
      if (any > 1) { var F = L.filter(function (x) { return x.classList.contains('jx-f'); }), all = el('button', 'jx-all'); all.type = 'button'; var sync = function () { all.textContent = F.every(function (x) { return x.classList.contains('on'); }) ? '모두 접기' : '모두 펼치기'; }; all.onclick = function () { var o = all.textContent === '모두 펼치기'; F.forEach(function (x) { x.classList.toggle('on', o); acc(x); }); sync(); }; sync(); u.after(all); } else sync = function () { };
    });
    q('.indgrid').forEach(function (g) { var P = [].slice.call(g.children); if (P.length < 2) return; g.before(pick(P.map(function (p) { return p.querySelector('h3').textContent; }), P, '산업 선택')); g.classList.add('jx-on'); });
    q('.indpane > .full').forEach(function (f) { var dd = f.querySelector('dd'), dt = f.querySelector('dt'); if (!dd || dd.children.length) return; var t = dd.textContent; if (/자주 쓰는 말/.test(dt.textContent)) { dd.textContent = ''; var g = el('div', 'jx-tg'); t.split(' · ').forEach(function (w, i) { if (i) g.append(el('i', 'u3-sr', ' · ')); g.append(el('span', '', w)); }); dd.append(g); } else { dd.textContent = ''; lead(dd, t); } });
    q('.size-grid').forEach(function (g) { if (!nar() || g.children.length < 2) return; var P = [].slice.call(g.children); g.before(pick(P.map(function (p) { return p.querySelector('b').textContent; }), P, '회사 규모 선택')); });
    q('.voices').forEach(function (v) {
      var B = [].slice.call(v.children); if (B.length < 2) return; var w = el('div', 'jx-vo'), m = el('div', 'jx-mv'), a = el('button', '', '←'), b = el('button', '', '→'), c = el('span'); a.type = b.type = 'button'; a.setAttribute('aria-label', '이전 말'); b.setAttribute('aria-label', '다음 말'); v.before(w); w.append(v, m); m.append(a, b, c); v.tabIndex = 0; v.setAttribute('aria-label', '현직자의 말, 옆으로 넘겨 보기');
      function at() { var x = v.getBoundingClientRect().left + parseFloat(getComputedStyle(v).paddingLeft), k = 0, d = 1e9; B.forEach(function (e, i) { var y = Math.abs(e.getBoundingClientRect().left - x); if (y < d) { d = y; k = i; } }); return k; }
      function upd() { var k = at(), e = v.scrollLeft + v.clientWidth >= v.scrollWidth - 4, vis = !nar() ? 2 : 1; a.disabled = v.scrollLeft < 4; b.disabled = e; c.textContent = (e ? B.length : Math.min(B.length, k + vis)) + ' / ' + B.length; }
      function mv(d) { var k = Math.max(0, Math.min(B.length - 1, at() + d)); v.scrollBy({ left: B[k].getBoundingClientRect().left - v.getBoundingClientRect().left - parseFloat(getComputedStyle(v).paddingLeft), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
      a.onclick = function () { mv(-1); }; b.onclick = function () { mv(1); }; v.addEventListener('scroll', function () { clearTimeout(v._t); v._t = setTimeout(upd, 60); }, { passive: true }); W.addEventListener('resize', upd); upd(); setTimeout(upd, 400); v._upd = upd; root.addEventListener('click', function () { setTimeout(upd, 60); });
    });
    q('.skz li[data-why]').forEach(function (li) {
      var f = el('div', 'f'), r = el('div', 'r'), nm = li.querySelector('b').textContent; while (li.firstChild) f.append(li.firstChild); r.append(el('small', '', '왜 필요할까'), el('p', '', li.dataset.why)); li.append(f, r); li.classList.add('jx-w'); li.tabIndex = 0;
      li.onclick = function () { if (matchMedia('(hover:hover)').matches) return; var on = li.classList.contains('on'); q('.skz li.on').forEach(function (x) { x.classList.remove('on'); }); li.classList.toggle('on', !on); };
      li.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); li.classList.toggle('on'); } else if (e.key === 'Escape') li.classList.remove('on'); };
    });
    q('.skz').forEach(function (z) { if (!z.querySelector('.jx-w')) return; var t = el('p', 'skz-tip'); t.append(el('i', '', '왜?'), matchMedia('(hover:hover)').matches ? '카드에 마우스를 올리면 왜 필요한지 나와요' : '카드를 누르면 왜 필요한지 나와요'); z.prepend(t); });
    q('.entry').forEach(function (g) { g.classList.add('jx-en'); var P = [].slice.call(g.children); P.forEach(function (p) { var v = p.querySelector('.v'), t = v.firstChild; if (t && t.nodeType === 3) { var s = el('span'); lead(s, t.textContent); t.replaceWith(s); } }); if (nar()) g.before(pick(P.map(function (p) { return p.querySelector('.k').firstChild.textContent; }), P, '들어가는 길 선택')); });
    var sm = root.querySelector('.u3-sum'), mo = root.querySelector('.u3-more'); if (sm && mo && !nar() && sm.scrollHeight > sm.clientHeight + 4) { mo.hidden = false; mo.onclick = function () { sm.classList.add('all'); mo.hidden = true; }; }
  }
  W.JX = JX; JX(D.querySelector('main.jobpage.u3j'));
})();
