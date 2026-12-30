(() => {
  const figure = document.getElementById('shirt-sales');
  const options = figure.querySelector('.shirt-switch');
  const buttons = options.querySelectorAll('button');
  const format = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('ko-KR') + '원';
  const unit = JSON.parse(document.getElementById('tj-data').textContent)
    .find(job => job.slug === 'shirts').calc.pay;
  function select(chosen) {
    const cost = Number(chosen.dataset.sample);
    for (const button of buttons) button.setAttribute('aria-pressed', String(chosen === button));
    figure.querySelector('[data-earnings]').textContent = cost ? '샘플비까지 빼면' : '이번 달 수입';
    for (const [index, row] of [...figure.querySelectorAll('tbody tr')].entries()) {
      row.lastElementChild.textContent = format(index * unit - cost);
    }
    figure.querySelector('output').textContent = cost
      ? '두 장을 팔아 받은 ' + format(2 * unit) + '에서 샘플비 ' + format(cost) + '을 빼면 ' + format(2 * unit - cost) + '이 남아요.'
      : '두 장을 팔고 샘플을 또 사지 않으면 ' + format(2 * unit) + '이 남아요.';
  }
  for (const button of buttons) button.addEventListener('click', () => select(button));
  select(buttons[0]);
  options.hidden = false;
})();
