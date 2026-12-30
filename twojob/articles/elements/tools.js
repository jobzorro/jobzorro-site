(() => {
  const scene = document.querySelector('[data-scene="elements"]');
  if (!scene) return;
  const buttons = scene.querySelectorAll('[data-background]');
  const drawing = scene.querySelector('svg');
  const paper = scene.querySelector('.latte-paper');
  const caption = scene.querySelector('figcaption');
  const update = button => {
    const clear = button.dataset.background === 'clear';
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    paper.style.display = clear ? 'none' : '';
    drawing.setAttribute('aria-label', clear ? '체크무늬가 잔 둘레까지 이어지는 메뉴판' : '그림 뒤 흰 네모가 체크무늬를 가린 메뉴판');
    caption.textContent = clear ? '잔만 남기면 메뉴판 무늬가 이어져요' : '흰 네모가 메뉴판 무늬를 가려요';
  };
  buttons.forEach(button => button.addEventListener('click', () => update(button)));
  update(buttons[0]);
  scene.querySelector('.scene-options').hidden = false;
})();
