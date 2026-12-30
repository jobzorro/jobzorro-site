(() => {
  const clock = document.getElementById('milk-clock');
  const control = clock.querySelector('#milk-ride');
  const input = control.querySelector('input');
  const time = m => m < 0 ? '전날 오후 11시 ' + (60 + m) + '분' : '오전 ' + (Math.floor(m / 60) || 12) + '시' + (m % 60 ? ' ' + m % 60 + '분' : '');
  function update() {
    const by = input.valueAsNumber;
    const last = Math.min(by - 15, 7 * 60);
    const label = time(by);
    input.setAttribute('aria-valuetext', label);
    control.querySelector('[data-by]').textContent = label;
    control.querySelector('output').textContent = '마지막 배달은 ' + time(last) + '까지예요.'
      + (by > last + 15 ? ' 대리점 마감이 오전 7시예요.' : '');
    for (const cell of clock.querySelectorAll('[data-round]')) {
      const start = last - Number(cell.dataset.round);
      cell.textContent = start < 0 ? '자정 전에 배달을 시작해야 해서 어려워요.' : time(start - 15);
    }
  }
  input.addEventListener('input', update);
  update();
  control.hidden = false;
})();
