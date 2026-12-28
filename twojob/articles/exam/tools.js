(() => {
  const box = document.getElementById('exam-ride');
  const frame = box.closest('figure');
  const input = box.querySelector('input');
  const clock = m => (m < 720 ? '오전 ' : '오후 ') + (Math.floor(m / 60) % 12 || 12)
    + '시' + (m % 60 ? ' ' + (m % 60) + '분' : '');
  function update() {
    const ride = Number(input.value);
    const arrival = clock(17 * 60 + ride);
    const label = ride + '분';
    input.setAttribute('aria-valuetext', label);
    box.querySelector('[data-ride]').textContent = label;
    frame.querySelector('[data-leave]').textContent = clock(500 - ride);
    frame.querySelector('[data-home]').textContent = arrival;
    const gap = 30 - ride;
    const status = gap === 0 ? '약속 시각에 딱 맞아요.' :
      gap > 0 ? '약속까지 ' + gap + '분 남아요.' : '약속에 ' + (-gap) + '분 늦어요.';
    box.querySelector('output').textContent = arrival + '에 집에 도착해요. ' + status;
  }
  input.addEventListener('input', update);
  update();
  box.hidden = false;
})();
