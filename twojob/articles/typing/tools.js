(() => {
  const scene = document.querySelector('[data-scene="typing"]');
  if (!scene) return;
  const turn = scene.querySelector('.paper-turn');
  const choices = scene.querySelectorAll('[data-view]');
  function show(side) {
    scene.dataset.side = side;
    turn.setAttribute('aria-label', side === 'front' ? '종이 네 장의 뒷면 보기' : '종이 네 장의 앞면 보기');
    choices.forEach(button => button.setAttribute('aria-pressed', button.dataset.view === side));
  }
  turn.addEventListener('click', () => show(scene.dataset.side === 'front' ? 'back' : 'front'));
  choices.forEach(button => button.addEventListener('click', () => show(button.dataset.view)));
  turn.disabled = false;
  scene.querySelector('.scene-options').hidden = false;
})();
