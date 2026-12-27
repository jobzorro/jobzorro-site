(() => {
  'use strict';
  // 이 비교는 매일 끝낸 상품만 세며 월수입 계산기 설정은 건드리지 않는다.
  const figure = document.getElementById('evenings');
  const find = query => figure.querySelector(query);
  const input = find('#outfit-time');
  function update() {
    const minutes = Number(input.value);
    const count = Math.floor(120 / minutes);
    const month = count * 20;
    const total = month * 1500;
    const money = n => n.toLocaleString('ko-KR') + '원';
    const delta = total - 200000;
    input.setAttribute('aria-valuetext', minutes + '분');
    find('[data-time]').textContent = find('[data-duration]').textContent = minutes + '분';
    find('[data-daily]').textContent = count + '건';
    find('[data-total]').textContent = month + '건';
    find('[data-income]').textContent = money(total);
    find('#outfit-result').textContent = '하루 ' + count + '벌씩 마치면 한 달 ' + money(total)
      + '. 구매대행보다 ' + money(Math.abs(delta)) + (delta > 0 ? ' 더 벌어요.' : ' 덜 벌어요.');
  }
  input.addEventListener('input', update);
  update();
  find('.upload-time').hidden = false;
})();
