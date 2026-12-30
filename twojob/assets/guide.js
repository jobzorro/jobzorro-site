(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const key = 'jz:twojob:saved.v1';
  const query = one('#tj-query');
  const cards = all('.tj-card');
  const filters = all('[data-filter]');
  let filter = '';
  let saved = new Set();
  const warn = () => {
    one('.tj-status').textContent = '브라우저 저장이 제한돼 이 페이지를 떠나면 변경 사항이 사라질 수 있어요.';
  };
  const plain = s => s.toLowerCase().replace(/\s+/g, '');
  function filterCards() {
    const term = plain(query.value);
    one('.tj-discover').hidden = Boolean(term || filter);
    const edit = one('.tj-edit-query');
    edit.hidden = !term;
    edit.textContent = term ? '‘' + query.value.trim() + '’ 검색어 수정' : '';
    let n = 0;
    for (const card of cards) {
      const inGroup = filter === 'saved' ? saved.has(card.dataset.id) : !filter || filter === card.dataset.topic;
      card.hidden = !(inGroup && plain(card.dataset.tokens).includes(term));
      if (!card.hidden) n++;
    }
    filters.forEach(button => button.setAttribute('aria-pressed', String(filter === button.dataset.filter)));
    const label = filter === 'saved' ? '저장한 글' : filter || '전체 도감';
    one('#tj-caption').textContent = term ? '검색 결과' : label;
    one('#tj-count').textContent = n + '편';
    one('#tj-empty').hidden = n > 0;
    one('#tj-empty p').textContent = filter === 'saved' && !term ? '저장한 글이 없어요. 관심 있는 투잡에서 저장을 눌러 보세요.' : '조건에 맞는 글이 없어요.';
  }
  function update() {
    for (const button of all('[data-save]')) {
      const active = saved.has(button.dataset.save);
      button.setAttribute('aria-pressed', String(active));
      button.querySelector('span').textContent = active ? '저장됨' : '저장';
    }
    if (query) filterCards();
  }
  function restore() {
    try { saved = new Set(JSON.parse(localStorage.getItem(key) || '[]')); }
    catch { warn(); }
    update();
  }
  all('[data-save]').forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.save;
    saved.has(id) ? saved.delete(id) : saved.add(id);
    try { localStorage.setItem(key, JSON.stringify([...saved])); } catch { warn(); }
    update();
  }));
  if (query) {
    const params = new URLSearchParams(location.search);
    query.value = params.get('q') || '';
    filter = params.has('saved') ? 'saved' : params.get('topic') || '';
    if (!filters.some(b => b.dataset.filter === filter)) filter = '';
    function search() {
      filterCards();
      const args = new URLSearchParams();
      if (query.value.trim()) args.set('q', query.value.trim());
      if (filter === 'saved') args.set('saved', '1');
      else if (filter) args.set('topic', filter);
      history.replaceState(null, '', '/twojob/' + (args.size ? '?' + args : '') + '#catalog');
    }
    const catalog = one('#catalog');
    function showResults() {
      // 추천 영역이 접히거나 다시 나타나더라도 목록 첫 줄을 같은 위치에 둔다.
      catalog.scrollIntoView({block: 'start', behavior: 'instant'});
    }
    filters.forEach(b => b.addEventListener('click', () => {
      filter = b.dataset.filter;
      if (!filter || filter === 'saved') query.value = '';
      search();
      showResults();
    }));
    query.addEventListener('input', search);
    query.form.addEventListener('submit', e => {
      e.preventDefault();
      search();
      one('#catalog h2').focus({preventScroll: true});
      showResults();
    });
    one('.tj-edit-query').addEventListener('click', () => {
      query.focus({preventScroll: true});
      query.select();
      query.scrollIntoView({block: 'center'});
    });
    one('#tj-surprise').addEventListener('click', () => {
      location.href = cards[Math.floor(Math.random() * cards.length)].querySelector('a').href;
    });
  } else {
    const jump = one('#tj-jump');
    jump.addEventListener('change', () => {
      if (jump.value) location.hash = jump.value;
      jump.selectedIndex = 0;
    });
    const links = all('.tj-toc nav a');
    const sections = links.map(a => document.getElementById(a.hash.slice(1)));
    let scheduled = false;
    function highlight() {
      const active = sections.filter(s => s.getBoundingClientRect().top <= 195).pop() || sections[0];
      links.forEach(a => {
        if (a.hash === '#' + active.id) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      });
      scheduled = false;
    }
    addEventListener('scroll', () => {
      if (!scheduled) requestAnimationFrame(highlight);
      scheduled = true;
    }, {passive:true});
    highlight();
  }
  addEventListener('storage', e => { if (e.key === key || !e.key) restore(); });
  addEventListener('pageshow', e => { if (e.persisted) restore(); });
  restore();
})();
