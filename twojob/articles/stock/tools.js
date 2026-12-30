(() => {
  const scene = document.querySelector('[data-scene="stock"]');
  if (!scene) return;
  const photo = scene.querySelector('img');
  const choices = scene.querySelectorAll('[data-shot]');
  const message = scene.querySelector('.boot-copy');
  const toggle = scene.querySelector('.boot-toggle');
  const result = scene.querySelector('.scene-result');
  function update() {
    const wide = scene.dataset.view === 'wide';
    choices.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.shot === scene.dataset.view)));
    photo.alt = wide ? '젖은 바닥 오른쪽에 놓인 노란 장화 한 켤레' : '노란 장화 표면에 맺힌 물방울을 화면 가득 담은 모습';
    toggle.setAttribute('aria-pressed', String(!message.hidden));
    toggle.querySelector('span').textContent = message.hidden ? '안내 문구 넣기' : '안내 문구 숨기기';
    result.textContent = message.hidden
      ? (wide ? '장화 왼쪽으로 젖은 바닥이 넓게 남아요. 여기에 공지를 넣어 보세요.' : '장화 표면의 물방울이 잘 보여요. 여기에 공지를 넣어 보세요.')
      : (wide ? '왼쪽 바닥에 준비물을 적어도 오른쪽 장화가 온전히 보여요.' : '글자가 장화에 맺힌 물방울을 가려요. 밝은 노란색 위에선 흰 글씨도 덜 또렷해요.');
  }
  choices.forEach(b => b.addEventListener('click', () => { scene.dataset.view = b.dataset.shot; update(); }));
  toggle.addEventListener('click', () => { message.hidden = !message.hidden; update(); });
})();
