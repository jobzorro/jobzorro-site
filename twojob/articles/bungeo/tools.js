(() => {
  const scene = document.querySelector('[data-scene="bungeo"]');
  if (!scene) return;
  const options = scene.querySelector('.scene-options');
  const result = scene.querySelector('.scene-result');
  const threePeople = result.textContent;
  function update(order) {
    scene.dataset.order = order;
    for (const button of options.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(Number(button.value) === order));
    }
    scene.querySelector('[data-first]').textContent = Math.min(10, order) + '마리';
    scene.querySelector('[data-wait]').textContent = Math.max(order - 10, 0) + '마리';
    result.textContent = order === 8 ? '두 손님에게 네 마리씩 드리고도 틀에 두 칸이 남아요.'
      : order === 12 ? threePeople
      : '세 번째 손님 몫 두 마리와 네 번째 손님 몫 네 마리는 다음 판에 구워야 해요.';
  }
  options.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) update(Number(button.value));
  });
  options.hidden = false;
})();
