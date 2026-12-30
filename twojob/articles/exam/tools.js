(() => {
  const box = document.getElementById('exam-ride');
  if (!box) return;
  const article = box.closest('#read');
  const input = box.querySelector('input');
  const clock = m => (m < 720 ? '오전 ' : '오후 ') + (Math.floor(m / 60) % 12 || 12)
    + '시' + (m % 60 ? ' ' + (m % 60) + '분' : '');
  const pad = n => String(n).padStart(2, '0');
  const gather = 8 * 60 + 20;
  const finish = 17 * 60;
  const appointment = 17 * 60 + 30;
  function update() {
    const ride = Number(input.value);
    const leave = gather - ride;
    const arrival = clock(finish + ride);
    const label = ride + '분';
    input.setAttribute('aria-valuetext', label);
    article.querySelectorAll('[data-ride]').forEach(el => { el.textContent = label; });
    article.querySelector('[data-departure]').textContent = pad(Math.floor(leave / 60)) + ':' + pad(leave % 60);
    article.querySelector('[data-leave]').textContent = clock(leave);
    article.querySelector('[data-home]').textContent = arrival;
    const gap = appointment - finish - ride;
    const status = article.querySelector('#exam-home b');
    article.querySelector('#exam-home span').textContent = arrival + ' 귀가';
    status.dataset.gap = gap < 0 ? 'late' : 'on-time';
    status.textContent = gap === 0 ? '딱 맞아요' : gap > 0 ? gap + '분 남아요' : (-gap) + '분 늦어요';

    const total = finish - gather + 2 * ride;
    article.querySelector('[data-round]').textContent = (2 * ride) + '분';
    article.querySelector('[data-away]').textContent = Math.floor(total / 60) + '시간'
      + (total % 60 ? ' ' + (total % 60) + '분' : '');
    article.querySelector('[data-deadline]').textContent = gap < 0
      ? '편도 ' + label + '이면 늦어도 ' + clock(appointment - ride) + '에는 학교를 나서야 해요. 근무가 끝나기 ' + (-gap) + '분 전이라 이날은 맡기 어려워요.'
      : gap === 0 ? '편도 30분이면 오후 5시에 바로 나와야 딱 맞아요. 뒷정리에 시간이 더 걸리는지 물어보세요.'
      : '편도 ' + label + '이면 ' + arrival + '에 집에 도착해요. 오후 5시 반까지 ' + gap + '분이 남아요.';
    article.querySelector('[data-job-tip]').textContent = ride === 40
      ? '편도 20분이라면 ‘집합부터 종료·왕복’에 560분을 넣으세요.'
      : '선택한 편도 ' + label + '을 적용하려면 ‘집합부터 종료·왕복’에 ' + total + '분을 넣으세요.';
  }
  input.addEventListener('input', update);
  update();
  box.hidden = false;
})();
